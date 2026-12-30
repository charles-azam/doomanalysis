// Build time only: the outline of every country on the small maps of the front page.
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json' with { type: 'json' }
import { nations } from './nations.ts'

const size = { width: 440, height: 214 }
/** The left of the map holds only sea and the far side of Fiji, which is drawn on the right. */
const cut = 34
export const viewBox = `${cut} 0 ${size.width - cut} ${size.height}`
const topology = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>, world = feature(topology, topology.objects.countries)
const drawn = { ...world, features: world.features.filter((shape) => String(shape.id) !== '010') }, path = geoPath(geoNaturalEarth1().fitSize([size.width, size.height], drawn)).digits(1)
const byNumeric = new Map(nations.map((nation) => [nation.numeric, nation]))
const all = drawn.features.map((shape) => ({ nation: byNumeric.get(shape.properties.name === 'Kosovo' ? 'XKX' : String(shape.id)), line: path(shape) ?? '' }))
/** The countries of the simulation, then the outline of all the others in one. */
export const lands = all.flatMap(({ nation, line }) => (nation === undefined ? [] : [{ iso3: nation.iso3, line: line }]))
export const others = all.filter(({ nation }) => nation === undefined).map(({ line }) => line).join('')
