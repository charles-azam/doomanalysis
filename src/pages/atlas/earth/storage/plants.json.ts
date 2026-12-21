import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { HydroPlant } from '../../../../model/resources/hydropower.ts'

export function GET() {
  const plants = JSON.parse(
    gunzipSync(readFileSync('src/data/atlas/resources/hydro-plants.json.gz')).toString(),
  ) as Record<string, HydroPlant[]>
  const locations = JSON.parse(readFileSync('public/atlas/earth/storage/reservoirs/locations.json', 'utf-8')) as Record<
    number,
    { iso: string[] }
  >
  const connections: Record<number, [string, string, string][]> = {}
  for (const [iso, records] of Object.entries(plants)) {
    for (const p of records) {
      if (!p.grand) continue
      if (!locations[p.grand]?.iso.includes(iso))
        throw new Error('Station and reservoir territories disagree for ' + p.id)
      ;(connections[p.grand] ??= []).push([iso, p.id, p.name])
    }
  }
  return Response.json(connections)
}
