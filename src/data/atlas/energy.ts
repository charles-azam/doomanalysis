import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import observations from './observations.json' with { type: 'json' }
import { energyYear, type History, type OilTrade, type EnergyPlace } from '../../model/energy.ts'
import iso from 'i18n-iso-countries'
export const { data, oil } = JSON.parse(gunzipSync(readFileSync('src/data/atlas/energy.json.gz')).toString()) as {
  data: Record<string, History>
  oil: Record<string, OilTrade>
}
export const world = data.WLD[energyYear]
export const places: EnergyPlace[] = observations.rows.map(({ id, name, point, numeric }) => ({
  id,
  name,
  point: point as [number, number] | undefined,
  numeric,
  current: data[id]?.[energyYear] ?? {},
}))
const ids = new Set(places.map((p) => p.id))
export const extra = Object.fromEntries(
  Object.keys(oil)
    .filter((id) => !ids.has(id))
    .map((id) => [id, id === 'S19' ? 'Other Asia, nes' : (iso.getName(id, 'en', { select: 'alias' }) ?? id)]),
)
