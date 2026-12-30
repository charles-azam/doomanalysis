// Build time only: what the world map opens with.
import { lineOf, nations } from '../century/nations.ts'
import observations from './observations.json' with { type: 'json' }
import type { AheadCode, AheadFile } from '../../model/world-map.ts'

const years = Array.from({ length: 15 }, (_, at) => 2030 + 5 * at)
/** Sums and ranges to four figures, as the pages show them. */
const short = (value: number): number => Number(value.toPrecision(4))
export function aheadFileOf({ code }: { code: AheadCode }): AheadFile {
  const lines = nations.map(({ iso3 }) => [iso3, lineOf({ iso3: iso3, track: code })] as const)
  return {
    code: code, from: lines[0][1].past[0][0], years: years,
    past: Object.fromEntries(lines.map(([iso3, line]) => [iso3, line.past.map(([, value]) => short(value))])),
    ahead: Object.fromEntries(lines.map(([iso3, line]) => [iso3, line.ahead.filter(([year]) => years.includes(year)).map(([, low, middle, high]): [number, number, number] => [low, middle, high])])),
  }
}
/** Every place of the map. The countries of the simulation have a page of their own, from 1960 to 2100. */
export type MapPlace = { id: string; name: string; numeric: string; point?: [number, number]; path?: string }
const byCode = new Map(nations.map((nation) => [nation.iso3, nation]))
const rows = observations.rows as unknown as { id: string; name: string; numeric: string; point?: [number, number] }[]
export const mapPlaces: MapPlace[] = rows.map(({ id, name, numeric, point }) => ({ id: id, name: byCode.get(id)?.name ?? name, numeric: numeric, point: point, path: byCode.get(id)?.path }))
