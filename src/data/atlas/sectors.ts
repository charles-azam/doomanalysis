import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import iso from 'i18n-iso-countries'
import { places } from './energy.ts'
import { sectors, series, sources, type Dataset, type Sector, type Row } from '../../model/sector.ts'
export const { history, trade } = JSON.parse(
  gunzipSync(readFileSync('src/data/atlas/sectors.json.gz')).toString(),
) as Dataset
for (const path of ['materials', 'processes', 'generation']) {
  const materials = JSON.parse(gunzipSync(readFileSync('src/data/atlas/' + path + '.json.gz')).toString()) as Dataset
  for (const [id, annual] of Object.entries(materials.history)) {
    const country = (history[id] ??= {})
    for (const [year, row] of Object.entries(annual)) Object.assign((country[+year] ??= {}), row)
  }
  for (const [id, book] of Object.entries(materials.trade)) Object.assign((trade[id] ??= {}), book)
}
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
  const selected = (r: Row = {}) => Object.fromEntries(metrics.flatMap((k) => (r[k] == null ? [] : [[k, r[k]]])))
  const countries = places.map(({ id, name, point, numeric }) => ({
    id,
    name,
    point,
    numeric,
    current: selected(history[id]?.[2024]),
  }))
  if (
    ['semiconductors', 'plastics', 'copper', 'aluminium', 'cement', 'solar', 'wind', 'batteries', 'nuclear'].includes(
      slug,
    )
  )
    for (const [id, name] of Object.entries(other))
      countries.push({ id, name, point: undefined, numeric: '', current: selected(history[id]?.[2024]) })
  return countries
}
export const directory = (Object.keys(sectors) as Sector[]).map((slug) => {
  const entry = sectors[slug],
    m = entry.metrics[0],
    [title, , , provider] = series[m]
  const top = snapshot(slug)
    .filter((p) => p.current[m] != null)
    .sort((a, b) => b.current[m] - a.current[m])[0]
  return {
    ...entry,
    slug,
    title: slug === 'semiconductors' ? 'IC exports' : slug === 'fertilizers' ? 'Nitrogen output' : title,
    source: sources[provider],
    leader: top.name,
    share: (100 * top.current[m]) / history.WLD[2024][m],
  }
})
