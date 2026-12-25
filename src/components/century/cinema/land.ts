import type { GeometryCollection, MultiPolygon, Polygon, Topology } from 'topojson-specification'
import detailed from 'world-atlas/countries-50m.json' with { type: 'json' }

/** The land of the globe that fills a window: fine enough for a disc of a thousand pixels, and light enough to be drawn sixty times a second. */
export type Land = {
  /** Lines of points, longitude and latitude in hundredths of a degree, one after the other. Two countries share the line of their border. */ arcs: number[][]
  /** Each country by its ISO numeric code, and its rings as the lines they are made of: one below zero is walked backwards, as in topojson. */ shapes: { id: string; rings: number[][] }[]
  /** The lines between two countries. */ borders: number[]
}
type Point = [number, number]
/** The smallest corner that is kept and the smallest island, in square degrees at the equator. */
const corner = 0.012, island = 0.12

const flat = ([lon, lat]: Point, at: number): Point => [lon * Math.cos((at * Math.PI) / 180), lat]
/** Twice the size of a triangle, as it stands on the sphere at that latitude. */
function sizeOf([a, b, c]: [Point, Point, Point]): number {
  const [p, q, r] = [a, b, c].map((point) => flat(point, b[1]))
  return Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]))
}
/** Leaves out the corners that nobody would miss, the smallest first (Visvalingam and Whyatt). The two ends stay, where other lines meet. */
function lighter(line: Point[]): Point[] {
  const kept = [...line]
  for (;;) {
    let least = Infinity, at = -1
    for (let k = 1; k < kept.length - 1; k++) { const size = sizeOf([kept[k - 1], kept[k], kept[k + 1]]); if (size < least) { least = size; at = k } }
    if (at < 0 || least >= 2 * corner || kept.length <= 4) return kept
    kept.splice(at, 1)
  }
}
let known: Land | null = null
export function landOf(): Land {
  if (known !== null) return known
  const topology = detailed as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>, { scale, translate } = topology.transform!
  const lines = topology.arcs.map((arc): Point[] => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * scale[0] + translate[0], y * scale[1] + translate[1]] }) })
  const pointsOf = (ring: number[]): Point[] => ring.flatMap((at) => (at < 0 ? [...lines[~at]].reverse() : lines[at]).slice(1))
  const areaOf = (ring: number[]): number => { const points = pointsOf(ring), middle = points.reduce((sum, [, lat]) => sum + lat, 0) / points.length; return Math.abs(points.reduce((sum, point, k) => { const [a, b] = [flat(point, middle), flat(points[(k + 1) % points.length], middle)]; return sum + a[0] * b[1] - b[0] * a[1] }, 0)) / 2 }
  const shapes = topology.objects.countries.geometries.map((shape) => {
    const rings = shape.type === 'Polygon' ? (shape as Polygon).arcs : shape.type === 'MultiPolygon' ? (shape as MultiPolygon).arcs.flat() : []
    const sized = rings.map((ring) => ({ ring: ring, area: areaOf(ring) })).sort((a, b) => b.area - a.area)
    // A small country keeps its largest piece, however small that is.
    return { id: String(shape.id ?? ''), rings: sized.filter(({ area }, k) => k === 0 || area >= island).map(({ ring }) => ring) }
  }).filter(({ rings }) => rings.length > 0)
  const users = new Map<number, Set<string>>()
  shapes.forEach(({ id, rings }, k) => { for (const at of rings.flat()) { const line = at < 0 ? ~at : at; users.set(line, (users.get(line) ?? new Set()).add(`${id} ${k}`)) } })
  const order = [...users.keys()].sort((a, b) => a - b), place = new Map(order.map((line, k) => [line, k]))
  known = {
    arcs: order.map((line) => lighter(lines[line]).flatMap(([lon, lat]) => [Math.round(100 * lon), Math.round(100 * lat)])),
    shapes: shapes.map(({ id, rings }) => ({ id: id, rings: rings.map((ring) => ring.map((at) => (at < 0 ? ~place.get(~at)! : place.get(at)!))) })),
    borders: order.filter((line) => users.get(line)!.size > 1).map((line) => place.get(line)!),
  }
  return known
}
