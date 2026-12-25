// Build time only: the map that the page of today opens on.
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json' with { type: 'json' }
import { firstYear, historyStart, metrics, sourceFor } from './atlas/metrics.ts'
import observations from './atlas/observations.json' with { type: 'json' }
import { nations } from './century/nations.ts'

export const size = { width: 1112, height: 478 }
const code = 'SP.DYN.LE00.IN', least = 150
/** Years of life at birth, from the longest to the shortest, with the colours of the grades. */
export const steps = [
  { from: 80, color: '#1f569f', name: '80 and over' },
  { from: 75, color: '#5b93d3', name: '75 to 80' },
  { from: 70, color: '#a5c8ec', name: '70 to 75' },
  { from: 65, color: '#efe0b9', name: '65 to 70' },
  { from: 60, color: '#e39a6a', name: '60 to 65' },
  { from: 0, color: '#a8322c', name: 'under 60' },
]
export const without = { color: '#e6e6e0', name: 'no figure' }
export const colorOf = ({ years }: { years: number | null }): string => (years === null ? without.color : steps.find((step) => years >= step.from)!.color)

const seriesOf = new Map(observations.rows.map((row) => [row.id, (row.series as Record<string, (number | null)[] | undefined>)[code] ?? []]))
/** The last year in which nearly every country has a figure. */
const years = Array.from({ length: Math.max(...[...seriesOf.values()].map((series) => series.length)) }, (_, at) => at)
const at = years.findLast((at) => [...seriesOf.values()].filter((series) => series[at] != null).length >= least)!
export const year = firstYear + at, source = sourceFor({ code: code }), statistics = metrics.length, start = historyStart

export type Land = { d: string; name: string; /** The page of the country, where it has one. */ path: string | null; years: number | null }
const world = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const projection = geoNaturalEarth1().fitExtent([[0, 4], [size.width, size.height + 72]], { type: 'Sphere' }), draw = geoPath(projection).digits(1)
const nationAt = new Map(nations.map((nation) => [nation.numeric, nation]))
const rowAt = new Map(observations.rows.map((row) => [String(row.numeric).padStart(3, '0'), row]))
/** Antarctica is left out: nobody is born there. */
export const lands: Land[] = feature(world, world.objects.countries).features.filter((country) => country.id !== '010').map((country) => {
  const numeric = country.id === undefined ? '' : String(country.id).padStart(3, '0'), row = rowAt.get(numeric)
  // Kosovo, Northern Cyprus and Somaliland have no number on the map: only the first has a page.
  const nation = numeric === '' ? nations.find((entry) => entry.name === country.properties.name) : nationAt.get(numeric)
  const figure = seriesOf.get(nation?.iso3 ?? row?.id ?? '')?.[at] ?? null
  return { d: draw(country) ?? '', name: nation?.name ?? row?.name ?? country.properties.name, path: nation?.path ?? null, years: figure }
})
